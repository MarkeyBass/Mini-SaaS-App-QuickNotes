import { Request as ExpressRequest } from 'express';
import { NotesService } from './notes.service';
import { CreateNoteDto } from './dto/create-note.dto';
import { UpdateNoteDto } from './dto/update-note.dto';
type AuthRequest = ExpressRequest & {
    user: {
        userId: number;
        email: string;
    };
};
export declare class NotesController {
    private readonly notesService;
    constructor(notesService: NotesService);
    create(req: AuthRequest, dto: CreateNoteDto): Promise<import("./note.model").Note>;
    findAll(req: AuthRequest): Promise<import("./note.model").Note[]>;
    search(req: AuthRequest, tags: string): Promise<any[]>;
    findOne(req: AuthRequest, id: string): Promise<import("./note.model").Note>;
    update(req: AuthRequest, id: string, dto: UpdateNoteDto): Promise<import("./note.model").Note>;
    remove(req: AuthRequest, id: string): Promise<{
        deleted: boolean;
    }>;
}
export {};
