import type { IUserStatus } from "../user/user.interface.js";

export interface IRegisterPayload {
  name: string;
  email: string;
  password: string;
}

export interface ILoginPayload {
  email: string;
  password: string;
}

export interface IAccessTokenPayload {
  userId: string;
}

export interface IRefreshTokenPayload {
  userId: string;
}

export interface IAuthResponse {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    name: string;
    email: string;
    status: IUserStatus;
  };
}