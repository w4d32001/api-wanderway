import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateUserDto } from '../dto/create-user.dto';
import { UpdateUserDto } from '../dto/update-user.dto';

@Injectable()
export class UsersService {
  async create(createDto: CreateUserDto) {
    return { message: 'Action adds a new user' };
  }

  async findAll() {
    return { message: 'Action returns all users' };
  }

  async findOne(id: string) {
    return { message: `Action returns a #${id} user` };
  }

  async update(id: string, updateDto: UpdateUserDto) {
    return { message: `Action updates a #${id} user` };
  }

  async remove(id: string) {
    return { message: `Action removes a #${id} user` };
  }
}
