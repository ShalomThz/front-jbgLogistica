import { COLLECTION_STATUSES } from "@contexts/shared/domain/schemas/CollectionStatus";
import z from "zod";

export const changeCollectionStatusRequestSchema = z.object({
  status: z.enum(COLLECTION_STATUSES),
});

export type ChangeCollectionStatusRequest = z.infer<typeof changeCollectionStatusRequestSchema>;
