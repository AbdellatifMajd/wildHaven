/** Whether a PATCH has anything to send. */
export const hasChanges = (changes: object) => Object.keys(changes).length > 0;
