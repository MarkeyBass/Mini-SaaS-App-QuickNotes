// Sequelize model: user-owned note with tag array and timestamps.
import {
  Table,
  Column,
  Model,
  DataType,
  ForeignKey,
  BelongsTo,
  CreatedAt,
  UpdatedAt,
  Index,
} from 'sequelize-typescript';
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

type NoteCreationAttrs = Optional<
  NoteAttributes,
  'id' | 'createdAt' | 'updatedAt' | 'user'
>;

@Table({
  tableName: 'notes',
  timestamps: true,
})
export class Note
  extends Model<NoteAttributes, NoteCreationAttrs>
  implements NoteAttributes
{
  @Column({
    type: DataType.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  })
  declare id: number;

  @Index
  @ForeignKey(() => User)
  @Column({
    type: DataType.INTEGER,
    allowNull: false,
  })
  declare userId: number;

  @Column({
    type: DataType.STRING,
    allowNull: false,
  })
  declare title: string;

  @Column({
    type: DataType.TEXT,
    allowNull: false,
  })
  declare content: string;

  @Column({
    type: DataType.ARRAY(DataType.STRING),
    allowNull: false,
    defaultValue: [],
  })
  declare tags: string[];

  @CreatedAt
  @Column({ field: 'created_at' })
  declare createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at' })
  declare updatedAt: Date;

  @BelongsTo(() => User)
  declare user: User;
}
