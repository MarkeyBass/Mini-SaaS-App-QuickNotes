// Sequelize model: application user with email/password and note association.
import {
  Table,
  Column,
  Model,
  DataType,
  CreatedAt,
  UpdatedAt,
  HasMany,
  Index,
} from 'sequelize-typescript';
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

type UserCreationAttrs = Optional<
  UserAttributes,
  'id' | 'createdAt' | 'updatedAt' | 'notes'
>;

@Table({
  tableName: 'users',
  timestamps: true,
})
export class User
  extends Model<UserAttributes, UserCreationAttrs>
  implements UserAttributes
{
  @Column({
    type: DataType.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  })
  declare id: number;

  @Index
  @Column({
    type: DataType.STRING,
    allowNull: false,
    unique: true,
  })
  declare email: string;

  @Column({
    type: DataType.STRING,
    allowNull: false,
  })
  declare passwordHash: string;

  @Column({
    type: DataType.STRING,
    allowNull: true,
  })
  declare name?: string;

  @CreatedAt
  @Column({ field: 'created_at' })
  declare createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at' })
  declare updatedAt: Date;

  @HasMany(() => Note)
  declare notes: Note[];
}
