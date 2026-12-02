/** HID barcodes use ASCII. IME commits and Unicode typing belong to text fields. */
export function isComposingOrUnicodeKey(event: Pick<KeyboardEvent, 'key' | 'isComposing' | 'keyCode'>): boolean {
  return event.isComposing || event.keyCode === 229 || event.key === 'Process' || event.key === 'Dead' || /[^\x00-\x7F]/.test(event.key);
}
