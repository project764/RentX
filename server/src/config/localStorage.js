const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '../../data');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

class LocalStorage {
  constructor(collectionName) {
    this.collectionName = collectionName;
    this.filePath = path.join(DATA_DIR, `${collectionName}.json`);
    this.data = this.load();
  }

  load() {
    try {
      if (fs.existsSync(this.filePath)) {
        const content = fs.readFileSync(this.filePath, 'utf8');
        return JSON.parse(content);
      }
    } catch (error) {
      console.error(`Error loading ${this.collectionName}:`, error);
    }
    return [];
  }

  save() {
    try {
      fs.writeFileSync(this.filePath, JSON.stringify(this.data, null, 2), 'utf8');
    } catch (error) {
      console.error(`Error saving ${this.collectionName}:`, error);
    }
  }

  // Generate unique ID
  generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  // Find documents
  find(query = {}) {
    return this.data.filter(item => {
      return Object.keys(query).every(key => {
        return item[key] === query[key];
      });
    });
  }

  // Find one document
  findOne(query = {}) {
    return this.data.find(item => {
      return Object.keys(query).every(key => {
        return item[key] === query[key];
      });
    });
  }

  // Find by ID
  findById(id) {
    return this.data.find(item => item._id === id || item.id === id);
  }

  // Create new document
  async create(doc) {
    const newDoc = {
      ...doc,
      _id: this.generateId(),
      id: this.generateId(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    this.data.push(newDoc);
    this.save();
    return newDoc;
  }

  // Update document
  async updateOne(query, update) {
    const index = this.data.findIndex(item => {
      return Object.keys(query).every(key => {
        return item[key] === query[key];
      });
    });

    if (index === -1) return null;

    this.data[index] = {
      ...this.data[index],
      ...update,
      updatedAt: new Date().toISOString()
    };
    this.save();
    return this.data[index];
  }

  // Update by ID
  async findByIdAndUpdate(id, update) {
    const index = this.data.findIndex(item => item._id === id || item.id === id);
    
    if (index === -1) return null;

    this.data[index] = {
      ...this.data[index],
      ...update,
      _id: this.data[index]._id,
      id: this.data[index].id,
      updatedAt: new Date().toISOString()
    };
    this.save();
    return this.data[index];
  }

  // Delete document
  async deleteOne(query) {
    const index = this.data.findIndex(item => {
      return Object.keys(query).every(key => {
        return item[key] === query[key];
      });
    });

    if (index === -1) return null;

    const deleted = this.data.splice(index, 1)[0];
    this.save();
    return deleted;
  }

  // Delete by ID
  async findByIdAndDelete(id) {
    const index = this.data.findIndex(item => item._id === id || item.id === id);
    
    if (index === -1) return null;

    const deleted = this.data.splice(index, 1)[0];
    this.save();
    return deleted;
  }

  // Count documents
  count(query = {}) {
    return this.find(query).length;
  }

  // Save instance (for Mongoose compatibility)
  async save() {
    this.save();
    return this;
  }
}

module.exports = LocalStorage;
