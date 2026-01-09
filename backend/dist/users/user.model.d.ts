import { Model } from 'sequelize-typescript';
import { Optional } from 'sequelize';
import { Note } from '../notes/note.model';
interface UserAttributes {
    id: number;
    email: string;
    passwordHash: string;
    name?: string;
    createdAt: Date;
    updatedAt: Date;
    notes?: Note[];
}
type UserCreationAttrs = Optional<UserAttributes, 'id' | 'createdAt' | 'updatedAt' | 'notes'>;
export declare class User extends Model<UserAttributes, UserCreationAttrs> implements UserAttributes {
    id: number;
    email: string;
    passwordHash: string;
    name?: string;
    createdAt: Date;
    updatedAt: Date;
    notes: Note[];
}
export {};
