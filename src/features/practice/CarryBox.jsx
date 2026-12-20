import { forwardRef } from 'react';
import { AnswerBox } from './AnswerBox.jsx';

/**
 * A small carry (or borrow) box shown above/below its column. Shares all
 * behaviour with AnswerBox; only the visual size differs.
 */
export const CarryBox = forwardRef(function CarryBox({ captionText = 'carry', ...props }, ref) {
  return (
    <div className="flex flex-col items-center">
      <span className="mb-1 text-xs text-gray-400">{captionText}</span>
      <AnswerBox ref={ref} {...props} />
    </div>
  );
});
