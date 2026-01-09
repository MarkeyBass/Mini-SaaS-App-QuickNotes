import { Model } from 'sequelize-typescript';
import { Optional } from 'sequelize';
import { User } from '../users/user.model';
interface NoteAttributes {
    id: number;
    userId: number;
    title: string;
    content: string;
    tags: string[];
    createdAt: Date;
    updatedAt: Date;
    user?: User;
}
type NoteCreationAttrs = Optional<NoteAttributes, 'id' | 'createdAt' | 'updatedAt' | 'user'>;
export declare class Note extends Model<NoteAttributes, NoteCreationAttrs> implements NoteAttributes {
    id: number;
    userId: number;
    title: string;
    content: string;
    tags: string[];
    createdAt: Date;
    updatedAt: Date;
    user: User;
}
export {};
