import { useEffect, useState, useMemo } from 'react'

export function useTypewriter({ 
    content, 
    isActive = false, 
    delay = 50, 
    sentencePause = 800 
}) {
    const [displayed, setDisplayed] = useState("");
    
    useEffect(() => {
        if (typeof content !== "string") return;
        if (!isActive) {
            setDisplayed("");
            return;
        }
        
        setDisplayed("");       // reset when content changes
        let i = 0;
        let timeoutId;
        
        const typeNextChar = () => {
            if (i >= content.length) {
                return; // Finished typing
            }
            
            i += 1;
            setDisplayed(content.slice(0, i));
            
            // Check if we're at the end of a sentence
            const currentChar = content[i - 1];
            const isSentenceEnd = currentChar === '.' || currentChar === '!' || currentChar === '?';
            
            // Use longer delay at sentence end, otherwise use normal delay
            const nextDelay = isSentenceEnd ? sentencePause : delay;
            
            timeoutId = setTimeout(typeNextChar, nextDelay);
        };
        
        // Start typing
        timeoutId = setTimeout(typeNextChar, delay);
        
        return () => {
            if (timeoutId) clearTimeout(timeoutId);
        };
    }, [content, isActive, delay, sentencePause]);
    
    // Convert newlines to <br /> elements for visual display
    const renderedText = useMemo(() => {
        const lines = displayed.split('\n');
        return lines.map((line, index) => (
            <span key={index}>
                {line}
                {index < lines.length - 1 && <br />}
            </span>
        ));
    }, [displayed]);
    
    return {
        displayed,
        output: renderedText
    };
}
