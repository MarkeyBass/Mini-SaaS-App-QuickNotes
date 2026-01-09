// Users service: encapsulates basic user lookup and creation helpers.
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { User } from './user.model';

interface CreateUserPayload {
  email: string;
  passwordHash: string;
  name?: string;
}

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User)
    private readonly userModel: typeof User,
  ) {}

  async create(payload: CreateUserPayload): Promise<User> {
    return this.userModel.create(payload);
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.userModel.findOne({ where: { email } });
  }

  async findById(id: number): Promise<User | null> {
    return this.userModel.findByPk(id);
  }
}
