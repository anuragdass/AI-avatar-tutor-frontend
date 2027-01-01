import { baseApi as api } from "./base";
const injectedRtkApi = api.injectEndpoints({
  endpoints: (build) => ({
    register: build.mutation<RegisterApiResponse, RegisterApiArg>({
      query: (queryArg) => ({
        url: `/api/v1/auth/register`,
        method: "POST",
        body: queryArg.registerRequest,
      }),
    }),
    verifyEmail: build.mutation<VerifyEmailApiResponse, VerifyEmailApiArg>({
      query: (queryArg) => ({
        url: `/api/v1/auth/verify-email`,
        method: "POST",
        body: queryArg.tokenRequest,
      }),
    }),
    resendVerification: build.mutation<
      ResendVerificationApiResponse,
      ResendVerificationApiArg
    >({
      query: (queryArg) => ({
        url: `/api/v1/auth/resend-verification`,
        method: "POST",
        body: queryArg.emailRequest,
      }),
    }),
    logIn: build.mutation<LogInApiResponse, LogInApiArg>({
      query: (queryArg) => ({
        url: `/api/v1/auth/login`,
        method: "POST",
        body: queryArg.loginRequest,
      }),
    }),
    logOut: build.mutation<LogOutApiResponse, LogOutApiArg>({
      query: () => ({ url: `/api/v1/auth/logout`, method: "POST" }),
    }),
    forgotPassword: build.mutation<
      ForgotPasswordApiResponse,
      ForgotPasswordApiArg
    >({
      query: (queryArg) => ({
        url: `/api/v1/auth/forgot-password`,
        method: "POST",
        body: queryArg.emailRequest,
      }),
    }),
    resetPassword: build.mutation<
      ResetPasswordApiResponse,
      ResetPasswordApiArg
    >({
      query: (queryArg) => ({
        url: `/api/v1/auth/reset-password`,
        method: "POST",
        body: queryArg.resetPasswordRequest,
      }),
    }),
    getMe: build.query<GetMeApiResponse, GetMeApiArg>({
      query: () => ({ url: `/api/v1/auth/me` }),
    }),
    deleteAccount: build.mutation<
      DeleteAccountApiResponse,
      DeleteAccountApiArg
    >({
      query: (queryArg) => ({
        url: `/api/v1/auth/delete-account`,
        method: "POST",
        body: queryArg.passwordRequest,
      }),
    }),
    listSpaces: build.query<ListSpacesApiResponse, ListSpacesApiArg>({
      query: () => ({ url: `/api/v1/spaces` }),
    }),
    createSpace: build.mutation<CreateSpaceApiResponse, CreateSpaceApiArg>({
      query: (queryArg) => ({
        url: `/api/v1/spaces`,
        method: "POST",
        body: queryArg.spaceWrite,
      }),
    }),
    getSpace: build.query<GetSpaceApiResponse, GetSpaceApiArg>({
      query: (queryArg) => ({ url: `/api/v1/spaces/${queryArg.spaceId}` }),
    }),
    renameSpace: build.mutation<RenameSpaceApiResponse, RenameSpaceApiArg>({
      query: (queryArg) => ({
        url: `/api/v1/spaces/${queryArg.spaceId}`,
        method: "PATCH",
        body: queryArg.spaceWrite,
      }),
    }),
    deleteSpace: build.mutation<DeleteSpaceApiResponse, DeleteSpaceApiArg>({
      query: (queryArg) => ({
        url: `/api/v1/spaces/${queryArg.spaceId}`,
        method: "DELETE",
      }),
    }),
    listDocuments: build.query<ListDocumentsApiResponse, ListDocumentsApiArg>({
      query: (queryArg) => ({
        url: `/api/v1/spaces/${queryArg.spaceId}/documents`,
      }),
    }),
    getDocument: build.query<GetDocumentApiResponse, GetDocumentApiArg>({
      query: (queryArg) => ({
        url: `/api/v1/documents/${queryArg.documentId}`,
      }),
    }),
    deleteDocument: build.mutation<
      DeleteDocumentApiResponse,
      DeleteDocumentApiArg
    >({
      query: (queryArg) => ({
        url: `/api/v1/documents/${queryArg.documentId}`,
        method: "DELETE",
      }),
    }),
    listPassages: build.query<ListPassagesApiResponse, ListPassagesApiArg>({
      query: (queryArg) => ({
        url: `/api/v1/documents/${queryArg.documentId}/passages`,
        params: {
          position: queryArg.position,
        },
      }),
    }),
    listModels: build.query<ListModelsApiResponse, ListModelsApiArg>({
      query: () => ({ url: `/api/v1/models` }),
    }),
    listModes: build.query<ListModesApiResponse, ListModesApiArg>({
      query: () => ({ url: `/api/v1/tutor/modes` }),
    }),
    createConnection: build.mutation<
      CreateConnectionApiResponse,
      CreateConnectionApiArg
    >({
      query: (queryArg) => ({
        url: `/api/v1/tutor/connections`,
        method: "POST",
        body: queryArg.tutorConnectionCreate,
      }),
    }),
    createSession: build.mutation<
      CreateSessionApiResponse,
      CreateSessionApiArg
    >({
      query: (queryArg) => ({
        url: `/api/v1/spaces/${queryArg.spaceId}/sessions`,
        method: "POST",
        body: queryArg.studySessionCreate,
      }),
    }),
    listSessions: build.query<ListSessionsApiResponse, ListSessionsApiArg>({
      query: (queryArg) => ({
        url: `/api/v1/spaces/${queryArg.spaceId}/sessions`,
      }),
    }),
    getSession: build.query<GetSessionApiResponse, GetSessionApiArg>({
      query: (queryArg) => ({ url: `/api/v1/sessions/${queryArg.sessionId}` }),
    }),
    renameSession: build.mutation<
      RenameSessionApiResponse,
      RenameSessionApiArg
    >({
      query: (queryArg) => ({
        url: `/api/v1/sessions/${queryArg.sessionId}`,
        method: "PATCH",
        body: queryArg.studySessionRename,
      }),
    }),
    deleteSession: build.mutation<
      DeleteSessionApiResponse,
      DeleteSessionApiArg
    >({
      query: (queryArg) => ({
        url: `/api/v1/sessions/${queryArg.sessionId}`,
        method: "DELETE",
      }),
    }),
    listMessages: build.query<ListMessagesApiResponse, ListMessagesApiArg>({
      query: (queryArg) => ({
        url: `/api/v1/sessions/${queryArg.sessionId}/messages`,
        params: {
          before: queryArg.before,
          limit: queryArg.limit,
        },
      }),
    }),
    setHeard: build.mutation<SetHeardApiResponse, SetHeardApiArg>({
      query: (queryArg) => ({
        url: `/api/v1/sessions/${queryArg.sessionId}/messages/${queryArg.messageId}`,
        method: "PATCH",
        body: queryArg.messageHeard,
      }),
    }),
  }),
  overrideExisting: false,
});
export { injectedRtkApi as generatedApi };
export type RegisterApiResponse =
  /** status 202 Successful Response */ MessageResponse;
export type RegisterApiArg = {
  registerRequest: RegisterRequest;
};
export type VerifyEmailApiResponse = unknown;
export type VerifyEmailApiArg = {
  tokenRequest: TokenRequest;
};
export type ResendVerificationApiResponse =
  /** status 202 Successful Response */ MessageResponse;
export type ResendVerificationApiArg = {
  emailRequest: EmailRequest;
};
export type LogInApiResponse = /** status 200 Successful Response */ UserRead;
export type LogInApiArg = {
  loginRequest: LoginRequest;
};
export type LogOutApiResponse = unknown;
export type LogOutApiArg = void;
export type ForgotPasswordApiResponse =
  /** status 202 Successful Response */ MessageResponse;
export type ForgotPasswordApiArg = {
  emailRequest: EmailRequest;
};
export type ResetPasswordApiResponse = unknown;
export type ResetPasswordApiArg = {
  resetPasswordRequest: ResetPasswordRequest;
};
export type GetMeApiResponse = /** status 200 Successful Response */ UserRead;
export type GetMeApiArg = void;
export type DeleteAccountApiResponse = unknown;
export type DeleteAccountApiArg = {
  passwordRequest: PasswordRequest;
};
export type ListSpacesApiResponse =
  /** status 200 Successful Response */ SpaceRead[];
export type ListSpacesApiArg = void;
export type CreateSpaceApiResponse =
  /** status 201 Successful Response */ SpaceRead;
export type CreateSpaceApiArg = {
  spaceWrite: SpaceWrite;
};
export type GetSpaceApiResponse =
  /** status 200 Successful Response */ SpaceRead;
export type GetSpaceApiArg = {
  spaceId: string;
};
export type RenameSpaceApiResponse =
  /** status 200 Successful Response */ SpaceRead;
export type RenameSpaceApiArg = {
  spaceId: string;
  spaceWrite: SpaceWrite;
};
export type DeleteSpaceApiResponse = unknown;
export type DeleteSpaceApiArg = {
  spaceId: string;
};
export type ListDocumentsApiResponse =
  /** status 200 Successful Response */ DocumentRead[];
export type ListDocumentsApiArg = {
  spaceId: string;
};
export type GetDocumentApiResponse =
  /** status 200 Successful Response */ DocumentRead;
export type GetDocumentApiArg = {
  documentId: string;
};
export type DeleteDocumentApiResponse = unknown;
export type DeleteDocumentApiArg = {
  documentId: string;
};
export type ListPassagesApiResponse =
  /** status 200 Successful Response */ PassageRead[];
export type ListPassagesApiArg = {
  documentId: string;
  position: number[];
};
export type ListModelsApiResponse =
  /** status 200 Successful Response */ ModelCatalogRead;
export type ListModelsApiArg = void;
export type ListModesApiResponse =
  /** status 200 Successful Response */ TutorModeRead[];
export type ListModesApiArg = void;
export type CreateConnectionApiResponse =
  /** status 201 Successful Response */ TutorConnection;
export type CreateConnectionApiArg = {
  tutorConnectionCreate: TutorConnectionCreate;
};
export type CreateSessionApiResponse =
  /** status 201 Successful Response */ StudySessionRead;
export type CreateSessionApiArg = {
  spaceId: string;
  studySessionCreate: StudySessionCreate;
};
export type ListSessionsApiResponse =
  /** status 200 Successful Response */ StudySessionRead[];
export type ListSessionsApiArg = {
  spaceId: string;
};
export type GetSessionApiResponse =
  /** status 200 Successful Response */ StudySessionRead;
export type GetSessionApiArg = {
  sessionId: string;
};
export type RenameSessionApiResponse =
  /** status 200 Successful Response */ StudySessionRead;
export type RenameSessionApiArg = {
  sessionId: string;
  studySessionRename: StudySessionRename;
};
export type DeleteSessionApiResponse = unknown;
export type DeleteSessionApiArg = {
  sessionId: string;
};
export type ListMessagesApiResponse =
  /** status 200 Successful Response */ MessageRead[];
export type ListMessagesApiArg = {
  sessionId: string;
  before?: number | null;
  limit?: number;
};
export type SetHeardApiResponse = unknown;
export type SetHeardApiArg = {
  sessionId: string;
  messageId: string;
  messageHeard: MessageHeard;
};
export type MessageResponse = {
  message: string;
};
export type ValidationError = {
  loc: (string | number)[];
  msg: string;
  type: string;
  input?: any;
  ctx?: object;
};
export type HttpValidationError = {
  detail?: ValidationError[];
};
export type RegisterRequest = {
  email: string;
  password: string;
};
export type TokenRequest = {
  token: string;
};
export type EmailRequest = {
  email: string;
};
export type UserRead = {
  id: string;
  email: string;
};
export type LoginRequest = {
  email: string;
  password: string;
};
export type ResetPasswordRequest = {
  token: string;
  password: string;
};
export type PasswordRequest = {
  password: string;
};
export type SpaceRead = {
  id: string;
  name: string;
  created_at: string;
  last_active_at: string;
};
export type SpaceWrite = {
  name: string;
};
export type DocumentKind = "text" | "audio" | "video";
export type DocumentStatus = "pending" | "processing" | "ready" | "failed";
export type DocumentRead = {
  id: string;
  space_id: string;
  filename: string;
  kind: DocumentKind;
  size_bytes: number;
  status: DocumentStatus;
  error: string | null;
  summary: string | null;
  chunk_count: number;
  created_at: string;
  updated_at: string;
};
export type PassageRead = {
  position: number;
  location: string | null;
  text: string;
};
export type LlmProviderName = "openai" | "anthropic" | "google" | "ollama";
export type ChatModelRead = {
  /** Send this as `model` in a chat request */
  id: string;
  label: string;
};
export type ModelProviderRead = {
  id: LlmProviderName;
  label: string;
  /** False when the server has no key for this provider */
  available: boolean;
  /** Newest first */
  models: ChatModelRead[];
};
export type ModelCatalogRead = {
  default: string;
  providers: ModelProviderRead[];
};
export type TutorMode = "audio" | "video";
export type SessionProviderRead = {
  id: string;
  label: string;
  /** False when the server has no key for this provider */
  available: boolean;
};
export type TutorModeRead = {
  mode: TutorMode;
  /** Null when no provider for this mode is available */
  default: string | null;
  providers: SessionProviderRead[];
};
export type AnamConnection = {
  provider?: "anam";
  token: string;
  expires_at: string;
};
export type ElevenLabsConnection = {
  provider?: "elevenlabs";
  speech_token: string;
  speech_model: string;
  voice_id: string;
  transcription_token: string;
  transcription_model: string;
  expires_at: string;
};
export type LiveAvatarConnection = {
  provider?: "liveavatar";
  token: string;
};
export type OpenAiConnection = {
  provider?: "openai";
  token: string;
  expires_at: string;
};
export type TutorConnection = {
  mode: TutorMode;
  connection:
    | ({
        provider: "anam";
      } & AnamConnection)
    | ({
        provider: "elevenlabs";
      } & ElevenLabsConnection)
    | ({
        provider: "liveavatar";
      } & LiveAvatarConnection)
    | ({
        provider: "openai";
      } & OpenAiConnection);
};
export type TutorConnectionCreate = {
  mode: TutorMode;
  /** Defaults to the mode's default */
  provider?: string | null;
};
export type StudySessionRead = {
  id: string;
  space_id: string;
  /** Null until the user has said something */
  title: string | null;
  created_at: string;
  last_active_at: string;
};
export type StudySessionCreate = {
  /** Defaults to the first message */
  title?: string | null;
};
export type StudySessionRename = {
  title: string;
};
export type MessageRole = "user" | "assistant";
export type MessageStatus = "streaming" | "complete" | "interrupted" | "failed";
export type SourceRead = {
  /** The document may have been deleted since */
  document_id: string;
  filename: string;
  /** For example 'page 4', 'slide 2' or '12:30' */
  location: string | null;
  /** Positions of the text that was used. Read it from the document */
  passages?: number[];
};
export type MessageRead = {
  id: string;
  /** Pass the lowest one as `before` to get older messages */
  position: number;
  role: MessageRole;
  content: string;
  status: MessageStatus;
  /** Set when the user cut this message off */
  heard_chars: number | null;
  sources: SourceRead[];
  created_at: string;
};
export type MessageHeard = {
  /** How many characters of the message were spoken */
  heard_chars: number;
};
export const {
  useRegisterMutation,
  useVerifyEmailMutation,
  useResendVerificationMutation,
  useLogInMutation,
  useLogOutMutation,
  useForgotPasswordMutation,
  useResetPasswordMutation,
  useGetMeQuery,
  useDeleteAccountMutation,
  useListSpacesQuery,
  useCreateSpaceMutation,
  useGetSpaceQuery,
  useRenameSpaceMutation,
  useDeleteSpaceMutation,
  useListDocumentsQuery,
  useGetDocumentQuery,
  useDeleteDocumentMutation,
  useListPassagesQuery,
  useListModelsQuery,
  useListModesQuery,
  useCreateConnectionMutation,
  useCreateSessionMutation,
  useListSessionsQuery,
  useGetSessionQuery,
  useRenameSessionMutation,
  useDeleteSessionMutation,
  useListMessagesQuery,
  useSetHeardMutation,
} = injectedRtkApi;
