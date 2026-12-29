export type AuthStackParamList = {
  Welcome: undefined;
  Login: undefined;
  VerifyCode: { email: string };
};

export type AppStackParamList = {
  Friends: undefined;
  Chats: undefined;
  Chat: { id: string };
  Profile: undefined;
};
