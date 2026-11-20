import { Injectable } from '@nestjs/common';
import * as argon2 from 'argon2';

@Injectable()
export class PasswordHasherService {
  async hash(password: string) {
    const hashedPassword = await argon2.hash(password,{
      type: argon2.argon2id,
      memoryCost: 19456,    
      timeCost: 2,          
      parallelism: 1,    
    });
    return hashedPassword;
  }
  async verify(hashedPassword: string, password: string){
    return await argon2.verify(hashedPassword, password);
  }
}