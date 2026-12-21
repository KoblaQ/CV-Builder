import bcrypt from 'bcrypt';
import { IUser, NewUserEntry, UpdateUserEntry } from '../types';
import User from '../models/user';
import { USER_SALT_ROUNDS } from '../utils/config';

const getAllUsers = async (): Promise<IUser[]> => {
  return User.find({});
};

const findById = async (id: string): Promise<IUser | null> => {
  return User.findById(id);
};

const addUser = async (entry: NewUserEntry): Promise<IUser> => {
  const { password, ...rest } = entry;
  const passwordHash = await bcrypt.hash(password, USER_SALT_ROUNDS);

  const newUserEntry = new User({
    ...rest,
    email: rest.email.trim().toLowerCase(),
    passwordHash,
  });

  return newUserEntry.save();
};

const updateUser = async (
  id: string,
  updatedFields: UpdateUserEntry,
): Promise<IUser | null> => {
  return User.findByIdAndUpdate(
    id,
    { $set: updatedFields },
    { new: true, runValidators: true },
  );
};

const deleteUser = async (id: string): Promise<IUser | null> => {
  return User.findByIdAndDelete(id);
};

export default {
  getAllUsers,
  findById,
  addUser,
  deleteUser,
  updateUser,
};
