// Normalisasi galat `EISDIR` pada `fs.readlink` di drive FAT32 Windows menjadi `EINVAL`
// agar Webpack/Next.js memperlakukan berkas biasa sebagaimana standar NTFS/POSIX.
// Tidak melakukan apa pun di Linux/macOS (termasuk Vercel).
if (process.platform === "win32") {
  const fs = require("fs");
  const path = require("path");

  // Teruskan ke proses anak (worker Next.js) bila belum terpasang
  const selfFlag = `--require=${path.resolve(__filename).replace(/\\/g, "/")}`;
  const currentOpts = process.env.NODE_OPTIONS || "";
  if (!currentOpts.includes("win-readlink-fix.cjs")) {
    process.env.NODE_OPTIONS = currentOpts ? `${currentOpts} "${selfFlag}"` : `"${selfFlag}"`;
  }

  const toEinval = (err) => {
    if (err && err.code === "EISDIR") {
      err.code = "EINVAL";
      err.errno = -4071;
    }
    return err;
  };

  const origReadlink = fs.readlink;
  fs.readlink = function patchedReadlink(...args) {
    const cb = args[args.length - 1];
    if (typeof cb === "function") {
      args[args.length - 1] = function wrappedCb(err, linkString) {
        return cb(toEinval(err), linkString);
      };
    }
    return origReadlink.apply(this, args);
  };

  const origReadlinkSync = fs.readlinkSync;
  fs.readlinkSync = function patchedReadlinkSync(...args) {
    try {
      return origReadlinkSync.apply(this, args);
    } catch (err) {
      throw toEinval(err);
    }
  };

  if (fs.promises && typeof fs.promises.readlink === "function") {
    const origPromisesReadlink = fs.promises.readlink;
    fs.promises.readlink = async function patchedPromisesReadlink(...args) {
      try {
        return await origPromisesReadlink.apply(this, args);
      } catch (err) {
        throw toEinval(err);
      }
    };
  }
}
