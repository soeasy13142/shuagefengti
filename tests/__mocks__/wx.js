const storage = {};

global.wx = {
  getStorageSync(key) {
    return storage[key] || '';
  },
  setStorageSync(key, value) {
    storage[key] = value;
  },
  removeStorageSync(key) {
    delete storage[key];
  },
  clearStorageSync() {
    Object.keys(storage).forEach(k => delete storage[k]);
  },
  getStorage(options) {
    const { key, success } = options;
    const data = storage[key] !== undefined ? storage[key] : null;
    success && success({ data: data });
  },
  setStorage(options) {
    const { key, data, success } = options;
    storage[key] = data;
    success && success();
  },
  removeStorage(options) {
    const { key, success } = options;
    delete storage[key];
    success && success();
  },
  showToast(_options) {},
  showModal(_options) {},
  navigateTo(_options) {},
  redirectTo(_options) {},
  switchTab(_options) {},
  navigateBack() {},
  chooseMessageFile(_options) {},
  getFileSystemManager() {
    return {
      readFileSync(_filePath, _encoding) {
        return '';
      }
    };
  }
};

global.__clearMockStorage = () => {
  Object.keys(storage).forEach(k => delete storage[k]);
};
