const mongoose = require('mongoose');
const { ALLERGENS, CATEGORIES } = require('../utils/validateDish');

const dishSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 60 },
    price: {
      type: Number,
      required: true,
      min: [1, 'Price must be at least 1.'],
      max: [10000, 'Price must be at most 10000.'],
      validate: { validator: Number.isInteger, message: 'Price must be a whole number.' },
    },
    cat: { type: String, required: true, enum: CATEGORIES },
    allergens: { type: [{ type: String, enum: ALLERGENS }], default: [] },
    traces: { type: [{ type: String, enum: ALLERGENS }], default: [] },
    ingredients: {
      type: [String],
      validate: { validator: (v) => v.length > 0, message: 'Add at least one ingredient.' },
    },
    note: { type: String, default: '', maxlength: 150 },
    lastReviewedAt: { type: Date, default: Date.now },
  },
  {
    timestamps: true,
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

// One dish name per menu, ignoring upper/lower case (replaces UNIQUE(user_id, name) from SQLite)
dishSchema.index({ name: 1 }, { unique: true, collation: { locale: 'en', strength: 2 } });

module.exports = mongoose.model('Dish', dishSchema);
