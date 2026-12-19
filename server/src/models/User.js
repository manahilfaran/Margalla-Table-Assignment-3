const mongoose = require('mongoose');

const ROLES = ['manager', 'chef'];

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      minlength: 3,
      maxlength: 30,
      match: [/^[a-z0-9_]+$/, 'Username may only use letters, numbers and underscores.'],
    },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ROLES, default: 'chef', required: true },
  },
  {
    timestamps: true,
    toJSON: {
      versionKey: false,
      transform: (doc, ret) => {
        ret.id = ret._id;
        delete ret._id;
        delete ret.passwordHash; // never send the hash to the client
        return ret;
      },
    },
  }
);

module.exports = mongoose.model('User', userSchema);
module.exports.ROLES = ROLES;
