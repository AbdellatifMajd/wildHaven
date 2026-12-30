/** Why some of the files that were picked are not among the photos. */
export function PhotoErrors({ messages }: { messages: readonly string[] }) {
  return (
    <div role="alert" className="text-xs font-medium text-destructive empty:hidden">
      {messages.length > 0 && (
        <ul className="grid grid-cols-1 gap-1">
          {messages.map((message) => (
            <li key={message} className="break-words">
              {message}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
