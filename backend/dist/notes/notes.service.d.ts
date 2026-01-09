import type { Cache } from 'cache-manager';
import { Note } from './note.model';
import { CreateNoteDto } from './dto/create-note.dto';
import { UpdateNoteDto } from './dto/update-note.dto';
export declare class NotesService {
    private readonly noteModel;
    private readonly cache;
    constructor(noteModel: typeof Note, cache: Cache);
    create(userId: number, dto: CreateNoteDto): Promise<Note>;
    findAll(userId: number): Promise<Note[]>;
    findOne(userId: number, id: number): Promise<Note>;
    update(userId: number, id: number, dto: UpdateNoteDto): Promise<Note>;
    remove(userId: number, id: number): Promise<{
        deleted: boolean;
    }>;
    private cacheKey;
    search(userId: number, tags: string[]): Promise<any[]>;
    private invalidateUserSearchCaches;
}
