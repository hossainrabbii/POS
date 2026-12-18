import type { Document } from "mongoose";

export type IUserStatus = "ACTIVE" | "INACTIVE";

export interface IUser extends Document {
  name: string;
  email: string;
  password: string;
  phone?: string;
  alternativePhone?: string;
  address?: string;
  status: IUserStatus;
  passwordResetToken?: string;
  passwordResetExpires?: Date;
  createdAt?: Date;
  updatedAt?: Date;
}