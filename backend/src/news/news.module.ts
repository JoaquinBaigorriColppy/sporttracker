import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScheduleModule } from '@nestjs/schedule';
import { NewsArticle } from './entities/news.entity';
import { NewsService } from './news.service';
import { NewsController } from './news.controller';

/**
 * NewsModule
 *
 * Importa ScheduleModule para habilitar los cron jobs (@Cron).
 * Sin esto, los decoradores @Cron no se ejecutan.
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([NewsArticle]),
    ScheduleModule.forRoot(),
  ],
  providers: [NewsService],
  controllers: [NewsController],
  exports: [NewsService],
})
export class NewsModule {}
