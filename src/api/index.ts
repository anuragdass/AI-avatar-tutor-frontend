import { API_URL } from "./base"
import { generatedApi, type DocumentRead, type MessageRead } from "./generated"

export type {
  DocumentRead,
  DocumentStatus,
  MessageRead,
  PassageRead,
  SourceRead,
  SpaceRead,
  StudySessionRead,
  UserRead,
} from "./generated"

const PAGE_SIZE = 50

/** The generated endpoints, plus what each one makes out of date. */
export const api = generatedApi
  .enhanceEndpoints({
    endpoints: {
      getMe: { providesTags: ["Me"] },
      listSpaces: { providesTags: [{ type: "Space", id: "LIST" }] },
      getSpace: {
        providesTags: (_, __, { spaceId }) => [{ type: "Space", id: spaceId }],
      },
      createSpace: { invalidatesTags: [{ type: "Space", id: "LIST" }] },
      renameSpace: {
        invalidatesTags: (_, __, { spaceId }) => [
          { type: "Space", id: "LIST" },
          { type: "Space", id: spaceId },
        ],
      },
      // Not the deleted one itself: a page that still shows it would ask for it again.
      deleteSpace: {
        invalidatesTags: (_, error) =>
          error ? [] : [{ type: "Space", id: "LIST" }],
      },

      listDocuments: {
        providesTags: (_, __, { spaceId }) => [
          { type: "Document", id: spaceId },
        ],
      },
      getDocument: { providesTags: ["Document"] },
      listPassages: { providesTags: ["Document"] },
      deleteDocument: { invalidatesTags: ["Document"] },

      listSessions: { providesTags: [{ type: "Session", id: "LIST" }] },
      getSession: {
        providesTags: (_, __, { sessionId }) => [
          { type: "Session", id: sessionId },
        ],
      },
      createSession: {
        invalidatesTags: [
          { type: "Session", id: "LIST" },
          { type: "Space", id: "LIST" },
        ],
      },
      renameSession: {
        invalidatesTags: (_, __, { sessionId }) => [
          { type: "Session", id: "LIST" },
          { type: "Session", id: sessionId },
        ],
      },
      deleteSession: {
        invalidatesTags: (_, error) =>
          error
            ? []
            : [
                { type: "Session", id: "LIST" },
                { type: "Space", id: "LIST" },
              ],
      },
    },
  })
  .injectEndpoints({
    endpoints: (build) => ({
      uploadDocument: build.mutation<
        DocumentRead,
        { spaceId: string; file: File }
      >({
        query: ({ spaceId, file }) => {
          const body = new FormData()
          body.append("file", file)
          return {
            url: `/api/v1/spaces/${spaceId}/documents`,
            method: "POST",
            body,
          }
        },
        invalidatesTags: (_, __, { spaceId }) => [
          { type: "Document", id: spaceId },
        ],
      }),
      /** What somebody said in a short recording. */
      transcribe: build.mutation<{ text: string }, File>({
        query: (recording) => {
          const body = new FormData()
          body.append("file", recording)
          return { url: "/api/v1/tutor/transcriptions", method: "POST", body }
        },
      }),
      /** The first page has the newest messages. Each page is oldest first. */
      readHistory: build.infiniteQuery<MessageRead[], string, number | null>({
        infiniteQueryOptions: {
          initialPageParam: null,
          getNextPageParam: (page) =>
            page.length < PAGE_SIZE
              ? undefined
              : (page[0]?.position ?? undefined),
        },
        query: ({ queryArg: sessionId, pageParam: before }) => ({
          url: `/api/v1/sessions/${sessionId}/messages`,
          params: { limit: PAGE_SIZE, ...(before === null ? {} : { before }) },
        }),
        providesTags: (_, __, sessionId) => [
          { type: "Message", id: sessionId },
        ],
      }),
    }),
  })

export { API_URL }

export const {
  useGetMeQuery,
  useRegisterMutation,
  useLogInMutation,
  useLogOutMutation,
  useVerifyEmailMutation,
  useResendVerificationMutation,
  useForgotPasswordMutation,
  useResetPasswordMutation,
  useDeleteAccountMutation,
  useListSpacesQuery,
  useGetSpaceQuery,
  useCreateSpaceMutation,
  useRenameSpaceMutation,
  useDeleteSpaceMutation,
  useListDocumentsQuery,
  useUploadDocumentMutation,
  useGetDocumentQuery,
  useListPassagesQuery,
  useDeleteDocumentMutation,
  useListSessionsQuery,
  useGetSessionQuery,
  useCreateSessionMutation,
  useRenameSessionMutation,
  useDeleteSessionMutation,
  useReadHistoryInfiniteQuery,
  useListModelsQuery,
} = api
