import { Schema, model } from 'mongoose';

export interface ISkillsCategoryDoc {
  user: string;
  name: string;
  isVisible: boolean;
}

const skillsCategorySchema = new Schema<ISkillsCategoryDoc>(
  {
    user: { type: String, required: true, index: true },
    name: { type: String, required: true, trim: true },
    isVisible: { type: Boolean, default: true },
  },
  { timestamps: true },
);

skillsCategorySchema.index({ user: 1, name: 1 }, { unique: true });

skillsCategorySchema.set('toJSON', {
  transform: (_document, returnedObject: Record<string, any>) => {
    returnedObject.id = returnedObject._id?.toString();
    delete returnedObject._id;
    delete returnedObject.__v;
  },
});

const SkillsCategoryModel = model<ISkillsCategoryDoc>(
  'SkillsCategory',
  skillsCategorySchema,
);

export default SkillsCategoryModel;
