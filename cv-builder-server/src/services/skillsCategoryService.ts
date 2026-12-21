import SkillsCategoryModel from '../models/skillsCategory';
import { NewSkillsCategoryEntry } from '../types';

const getAllByUser = async (userId: string) => {
  return SkillsCategoryModel.find({ user: userId }).sort({ name: 1 });
};

const addCategory = async (userId: string, entry: NewSkillsCategoryEntry) => {
  const trimmedName = entry.name.trim();
  return SkillsCategoryModel.findOneAndUpdate(
    { user: userId, name: trimmedName },
    { $setOnInsert: { user: userId, name: trimmedName, isVisible: true } },
    { upsert: true, returnDocument: 'after' },
  );
};

export default {
  getAllByUser,
  addCategory,
};
