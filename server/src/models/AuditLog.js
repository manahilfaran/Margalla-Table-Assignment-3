const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema(
  {
    dish: { type: mongoose.Schema.Types.ObjectId, required: true }, // not a ref: the dish may be deleted
    dishName: { type: String, required: true },
    action: { type: String, enum: ['created', 'updated', 'reviewed', 'deleted'], required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    username: { type: String, required: true },
    summary: { type: String, default: '' },
  },
  {
    timestamps: { createdAt: 'at', updatedAt: false },
    toJSON: {
      versionKey: false,
      transform: (doc, ret) => {
        ret.id = ret._id;
        delete ret._id;
        return ret;
      },
    },
  }
);

auditLogSchema.index({ at: -1 });

module.exports = mongoose.model('AuditLog', auditLogSchema);
