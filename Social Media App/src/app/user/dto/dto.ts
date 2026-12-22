import { Types } from "mongoose";
import z from "zod";
import { CreateGroupSchema } from "./dto.zod";



export type CreateGroupDTO = z.output<typeof CreateGroupSchema>;