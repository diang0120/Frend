const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

/**
 * JsonStore - kho lưu trữ dữ liệu đơn giản dựa trên file JSON.
 * Phù hợp cho bot nhỏ/vừa, không cần setup database rời.
 * Dữ liệu được lưu ngay lập tức mỗi khi set/delete (ghi đồng bộ, an toàn dữ liệu).
 */
class JsonStore {
  constructor(filename, defaultData = {}) {
    this.filePath = path.join(DATA_DIR, filename);
    if (!fs.existsSync(this.filePath)) {
      fs.writeFileSync(this.filePath, JSON.stringify(defaultData, null, 2));
    }
    try {
      this.data = JSON.parse(fs.readFileSync(this.filePath, 'utf8'));
    } catch (err) {
      console.error(`[JsonStore] Lỗi đọc file ${filename}, khởi tạo lại dữ liệu rỗng:`, err.message);
      this.data = defaultData;
      this._save();
    }
  }

  _save() {
    fs.writeFileSync(this.filePath, JSON.stringify(this.data, null, 2));
  }

  get(key, fallback = undefined) {
    return this.data[key] !== undefined ? this.data[key] : fallback;
  }

  set(key, value) {
    this.data[key] = value;
    this._save();
    return value;
  }

  delete(key) {
    delete this.data[key];
    this._save();
  }

  has(key) {
    return Object.prototype.hasOwnProperty.call(this.data, key);
  }

  all() {
    return this.data;
  }
}

module.exports = {
  sticky: new JsonStore('sticky.json', {}),
  autoresponders: new JsonStore('autoresponders.json', {}),
  autoroles: new JsonStore('autoroles.json', {}),
};
