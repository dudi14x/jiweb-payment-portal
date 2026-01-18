import crypto from "crypto";

export function encrypt(text, key) {
  const md5 = crypto.createHash("md5").update(key).digest();
  const cipher = crypto.createCipheriv("aes-128-cbc", md5, md5);
  let encrypted = cipher.update(text, "utf8", "hex");
  encrypted += cipher.final("hex");
  return encrypted;
}

export function decrypt(text, key) {
  const md5 = crypto.createHash("md5").update(key).digest();
  const decipher = crypto.createDecipheriv("aes-128-cbc", md5, md5);
  let decrypted = decipher.update(text, "hex", "utf8");
  decrypted += decipher.final("utf8");
  return decrypted;
}
