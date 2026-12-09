import { beforeEach, expect, jest, test } from "@jest/globals";

const upload =
  jest.fn<
    (
      path: string,
      file: File,
      options: { contentType: string; upsert: boolean }
    ) => Promise<{ error: Error | null }>
  >();
const getPublicUrl =
  jest.fn<(path: string) => { data: { publicUrl: string } }>();
const from = jest.fn<
  (bucket: string) => {
    upload: typeof upload;
    getPublicUrl: typeof getPublicUrl;
  }
>(() => ({
  upload,
  getPublicUrl
}));

jest.unstable_mockModule("../supabase", () => ({
  supabase: { storage: { from } }
}));

const { uploadPhoto } = await import("../uploadPhoto");

beforeEach(() => {
  jest.clearAllMocks();
  upload.mockReset();
  getPublicUrl.mockReset();
});

test("rejects a non-image file without uploading it", async () => {
  const file = new File(["hello"], "notes.txt", {
    type: "text/plain"
  });

  await expect(uploadPhoto(file)).rejects.toThrow(
    "Please select an image."
  );
  expect(from).not.toHaveBeenCalled();
});

test("rejects an image larger than 5 MB without uploading it", async () => {
  const file = new File(
    [new Uint8Array(5 * 1024 * 1024 + 1)],
    "large.png",
    { type: "image/png" }
  );

  await expect(uploadPhoto(file)).rejects.toThrow(
    "Image must be smaller than 5 MB."
  );
  expect(from).not.toHaveBeenCalled();
});

test("uploads an image and returns its public URL", async () => {
  const file = new File(["image"], "photo.png", {
    type: "image/png"
  });
  upload.mockResolvedValue({ error: null });
  getPublicUrl.mockReturnValue({
    data: { publicUrl: "https://example.com/photo.png" }
  });

  await expect(uploadPhoto(file)).resolves.toBe(
    "https://example.com/photo.png"
  );
  expect(from).toHaveBeenCalledWith("images");
  expect(upload).toHaveBeenCalledWith(
    expect.stringMatching(/\.png$/),
    file,
    { contentType: "image/png", upsert: false }
  );
  expect(getPublicUrl).toHaveBeenCalledWith(
    upload.mock.calls[0][0]
  );
});

test("propagates an upload error", async () => {
  const file = new File(["image"], "photo.png", {
    type: "image/png"
  });
  upload.mockResolvedValue({
    error: new Error("Upload failed")
  });
  await expect(uploadPhoto(file)).rejects.toThrow(
    "Upload failed"
  );
  expect(getPublicUrl).not.toHaveBeenCalled();
});
