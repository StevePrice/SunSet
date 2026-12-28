// The photo a friend picked on the Share Page's "Send Louise a sunset" card, handed to the send
// screen (Build Spec 2.1: the file picker opens straight away). It's kept in memory only, across
// the client-side move to /s/[id]/send; a reload starts the send screen with no photo.
let picked: File | null = null;

export function pickPhoto(file: File): void {
  picked = file;
}

/** The picked photo, once (null if there isn't one). */
export function takePickedPhoto(): File | null {
  const file = picked;
  picked = null;
  return file;
}
