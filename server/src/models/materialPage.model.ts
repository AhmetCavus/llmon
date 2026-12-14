import { createCollection, Provider } from "yappio";

/**
 * One page of a note: a JPEG the browser made from a photo or a PDF page. Deleted with its
 * material. `size` is the picture's length in bytes, so limits never read the pictures.
 */
export type MaterialPageRecord = {
  ownerId: string;
  materialId: string;
  width: number;
  height: number;
  size: number;
  data: Buffer;
  createdAt: Date;
};

export default createCollection<MaterialPageRecord>("LlmonMaterialPage").withSchema({
  ownerId: { ...Provider.String, required: true, index: true },
  materialId: { ...Provider.String, required: true },
  width: { ...Provider.Number, required: true },
  height: { ...Provider.Number, required: true },
  size: { ...Provider.Number, required: true },
  data: { ...Provider.Mixed, required: true },
  createdAt: { ...Provider.Date, required: true },
});
