import { type HydratedDocument, model, Schema } from "mongoose";
import { AuthProvider, Gender } from "../../auth/enums/enums";
import type { IUser } from "../interfaces/user.interface";
import { Role } from "../../../lib/enums/role.enums";
import { emailSchema, NAME_MAX_LENGTH, NAME_MIN_LENGTH } from "../validation/user.rules";

export type UserDocument = HydratedDocument<IUser>;

const nameField = {
  type: String,
  required: true,
  minlength: NAME_MIN_LENGTH,
  maxlength: NAME_MAX_LENGTH,
  trim: true,
};

const userSchema = new Schema<IUser>({
  firstName: nameField,
  lastName: nameField,
  email: {
    type: String,
    required: true,
    trim: true,
    lowercase: true,
    index: { name: "idx_email_unique", unique: true },
    validate: (email: string) => emailSchema.safeParse(email).success,
  },
  password: {
    type: String,
    required: function () { return this.provider === AuthProvider.LOCAL; },
    trim: true,
  },
  phone: String,
  provider: { type: Number, enum: AuthProvider, default: AuthProvider.LOCAL },
  isVerified: { type: Boolean, default: false },
  dop: Date,
  gender: { type: Number, enum: Gender, default: Gender.MALE },
  role: { type: Number, enum: Role, default: Role.USER },
  isDeleted: { type: Boolean, default: false },
  // Keep the existing MongoDB field name for stored accounts.
  twoStepVerfication: { type: Boolean, default: false },
  profilePicPath: String,
  coverImagePaths: [String],
  cvPath: String,
  changeCredentialTime: Date,
  FCMTokens: [String],
}, {
  timestamps: true,
  virtuals: {
    fullName: { get(this: IUser) { return `${this.firstName} ${this.lastName}`; } },
  },
  toJSON: {
    virtuals: true,
    transform: (_doc, user) => ({
      id: user._id.toString(),
      firstName: user.firstName,
      lastName: user.lastName,
      fullName: [user.firstName, user.lastName].join(" "),
      profilePicPath: user.profilePicPath,
    }),
  },
  toObject: { virtuals: true },
});

export const userModel = model<IUser>("User", userSchema);
