import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { MeshoptDecoder } from 'meshoptimizer'
import { MANTA_MODEL_URL } from '../src/utils/model.js'
import { getRollPose, ROLL_DURATION, ROLL_TOTAL_DURATION } from '../src/utils/barrelRoll.js'
import { createWingMotion, recalibrateIdle, stepWingMotion } from '../src/utils/wingMotion.js'

const bytes = await readFile(new URL(`../public${MANTA_MODEL_URL}`, import.meta.url))
const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(
  bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '',
)

function makeRig(warmupFrames = 60, fps = 60) {
  const nodes = {}
  clone(scene).traverse(node => { if (node.name) nodes[node.name] = node })
  const motion = createWingMotion(nodes)
  const roll = { elapsed: ROLL_TOTAL_DURATION, active: false, sequence: 0 }
  for (let i = 0; i < warmupFrames; i++) stepWingMotion(motion, 1 / fps, roll)
  return { motion, roll }
}

function runRoll(rig, fps = 60, stopWhenRecovered = false) {
  const { motion, roll } = rig
  Object.assign(roll, { elapsed: 0, active: true, sequence: roll.sequence + 1 })
  let recoveredAt = null, peakDrag = 0, largestFrameChange = 0
  const peaks = Array.from({ length: 7 }, () => ({ angle: 0, time: 0 }))
  const previous = motion.wings.flat().map(joint => joint.bend.position)
  for (let frame = 1; frame <= 4 * fps; frame++) {
    roll.elapsed = frame / fps
    stepWingMotion(motion, 1 / fps, roll)
    let drag = 0
    motion.wings[0].forEach((left, i) => {
      const right = motion.wings[1][i]
      const angle = ((right.bend.position - right.rest.x) - (left.bend.position - left.rest.x)) / 2
      drag += angle
      if (angle > peaks[i].angle) peaks[i] = { angle, time: roll.elapsed }
    })
    peakDrag = Math.max(peakDrag, drag)
    motion.wings.flat().forEach((joint, i) => {
      assert.ok(Number.isFinite(joint.bend.position) && Number.isFinite(joint.bend.velocity))
      assert.ok(Math.abs(joint.bend.position - joint.rest.x) < 0.8, 'No excessive joint folding')
      largestFrameChange = Math.max(largestFrameChange, Math.abs(joint.bend.position - previous[i]))
      previous[i] = joint.bend.position
    })
    if (motion.settled && recoveredAt === null && roll.elapsed >= ROLL_DURATION) {
      recoveredAt = roll.elapsed
      roll.active = false
      if (stopWhenRecovered) break
    }
  }
  return { recoveredAt, peakDrag, largestFrameChange, peaks, angles: previous }
}

test('uses the authored bind pose from the actual production model', () => {
  const { motion } = makeRig(0)
  assert.equal(motion.wings.flat().length, 14)
  for (const joint of motion.wings.flat()) {
    assert.ok(Math.abs(joint.rest.x - joint.bone.rotation.x) < 1e-5)
    assert.ok(Math.abs(joint.rest.y - joint.bone.rotation.y) < 1e-5)
  }
})

test('wing drag grows toward the tips and reaches them later', () => {
  const result = runRoll(makeRig())
  assert.ok(result.peakDrag > 1 && result.peakDrag < 1.8, 'Clearly visible but bounded accumulated drag')
  assert.ok(result.peaks[6].angle > result.peaks[0].angle * 1.4)
  assert.ok(result.peaks[6].time > result.peaks[0].time + 0.2)
  assert.ok(result.recoveredAt > ROLL_DURATION && result.recoveredAt < ROLL_TOTAL_DURATION)
})

test('idle recalibration changes the target without changing joint pose or velocity', () => {
  const { motion, roll } = makeRig()
  Object.assign(roll, { active: true, sequence: 1 })
  for (let frame = 1; frame <= 156; frame++) {
    roll.elapsed = frame / 60
    stepWingMotion(motion, 1 / 60, roll)
  }
  const before = motion.wings.flat().map(joint => ({ ...joint.bend }))
  recalibrateIdle(motion)
  assert.deepEqual(motion.wings.flat().map(joint => ({ ...joint.bend })), before)
  const phaseBefore = motion.phase
  // A changed actual pose must affect the fit, rather than returning to a timer.
  for (const joint of motion.wings.flat()) joint.bend.position += 0.05
  recalibrateIdle(motion)
  assert.ok(Math.abs(motion.phase - phaseBefore) > 0.1)
})

test('30, 60, and 120 fps agree on the recovered pose', () => {
  const results = [30, 60, 120].map(fps => runRoll(makeRig(fps, fps), fps))
  for (const result of results.slice(1)) {
    result.angles.forEach((angle, i) => assert.ok(Math.abs(angle - results[0].angles[i]) < 1e-6))
    assert.ok(Math.abs(result.peakDrag - results[0].peakDrag) < 0.005)
  }
})

test('different idle starting poses and repeated rolls recover without snapping', () => {
  for (let phase = 0; phase < 12; phase++) {
    const rig = makeRig(phase * 15)
    for (let repeat = 0; repeat < 3; repeat++) {
      const result = runRoll(rig, 60, true)
      assert.ok(result.recoveredAt !== null && result.recoveredAt < ROLL_TOTAL_DURATION)
      assert.ok(result.largestFrameChange < 0.06, 'No pose snap across roll or recovery boundaries')
    }
  }
})

test('the full turn starts and ends with no driving angular impulse', () => {
  for (const time of [0, ROLL_DURATION]) {
    const pose = getRollPose(time)
    assert.equal(pose.angularVelocity, 0)
    assert.ok(pose.angularAcceleration === 0)
  }
  assert.equal(getRollPose(ROLL_DURATION).angle, Math.PI * 2)
})

test('recovery starts from the observed bone pose, including an external displacement', () => {
  const { motion, roll } = makeRig()
  const tip = motion.wings[0][6]
  tip.bone.rotation.x += 0.1
  const observed = tip.bone.rotation.x
  stepWingMotion(motion, 1 / 120, roll)
  assert.ok(Math.abs(tip.bone.rotation.x - observed) < 0.02)
})
