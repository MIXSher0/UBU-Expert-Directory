import { Fragment } from 'react';
import { escapeRegExp } from '../utils/expertUtils';

interface HighlightTextProps {
  text: string;
  tokens: string[];
}

export function HighlightText({ text, tokens }: HighlightTextProps) {
  if (!text || tokens.length === 0) {
    return <>{text}</>;
  }

  const sortedTokens = [...tokens]
    .filter((token) => token.length > 0)
    .sort((a, b) => b.length - a.length);

  if (sortedTokens.length === 0) {
    return <>{text}</>;
  }

  const pattern = new RegExp(`(${sortedTokens.map(escapeRegExp).join('|')})`, 'gi');
  const parts = text.split(pattern);

  return (
    <>
      {parts.map((part, index) => {
        if (!part) return null;
        const lower = part.toLowerCase();
        const isMatch = sortedTokens.some((token) => token === lower);
        return isMatch ? (
          <mark key={index} className="sd-hl">
            {part}
          </mark>
        ) : (
          <Fragment key={index}>{part}</Fragment>
        );
      })}
    </>
  );
}
