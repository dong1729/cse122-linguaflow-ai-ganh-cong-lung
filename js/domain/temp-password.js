// 32 ký tự, bỏ l, o, 0 và 1 vì dễ đọc nhầm khi gửi cho người dùng. 16 ký tự tương đương 80 bit ngẫu nhiên.
const LETTERS = "abcdefghijkmnpqrstuvwxyz23456789";
export function tempPassword(random = crypto.getRandomValues(new Uint8Array(16))) {
  return Array.from(random, (byte) => LETTERS[byte % LETTERS.length]).join("");
}
