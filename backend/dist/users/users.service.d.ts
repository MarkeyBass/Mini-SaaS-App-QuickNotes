import { User } from './user.model';
interface CreateUserPayload {
    email: string;
    passwordHash: string;
    name?: string;
}
export declare class UsersService {
    private readonly userModel;
    constructor(userModel: typeof User);
    create(payload: CreateUserPayload): Promise<User>;
    findByEmail(email: string): Promise<User | null>;
    findById(id: number): Promise<User | null>;
}
export {};
