import {
  Controller,
  Post,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  Request,
  Body,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { ImportService } from './import.service';
import { RacesService } from '../races/races.service';

/**
 * ImportController - Endpoint para importar carreras desde Excel
 *
 * POST /api/import/excel
 *
 * FLUJO:
 * 1. El frontend envia un archivo Excel via multipart/form-data
 * 2. Multer (middleware de NestJS) recibe el archivo en memoria
 * 3. ImportService parsea el Excel y extrae las carreras
 * 4. Retorna un preview (no inserta en DB todavia)
 *
 * POST /api/import/excel/confirm
 * 5. El frontend muestra el preview al usuario
 * 6. Si el usuario confirma, envia los datos parseados
 * 7. RacesService los inserta en la DB
 *
 * SEGURIDAD:
 * - @UseGuards(JwtAuthGuard): solo usuarios autenticados
 * - FileInterceptor con limits: max 5MB
 * - Solo acepta .xlsx y .xls
 * - ImportService valida y sanitiza cada campo
 */
@Controller('import')
@UseGuards(JwtAuthGuard)
export class ImportController {
  constructor(
    private importService: ImportService,
    private racesService: RacesService,
  ) {}

  /**
   * Sube un Excel y retorna un preview de las carreras parseadas.
   * NO inserta en la DB. El usuario debe confirmar despues.
   */
  @Post('excel')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: {
        fileSize: 5 * 1024 * 1024, // 5MB max
      },
      fileFilter: (_req, file, callback) => {
        const ext = file.originalname.split('.').pop()?.toLowerCase();
        if (ext && ['xlsx', 'xls'].includes(ext)) {
          callback(null, true);
        } else {
          callback(
            new BadRequestException('Solo se aceptan archivos .xlsx o .xls'),
            false,
          );
        }
      },
    }),
  )
  async parseExcel(@UploadedFile() file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('No se recibio ningun archivo');
    }

    const result = this.importService.parseExcel(file.buffer, file.originalname);

    return {
      fileName: file.originalname,
      totalRows: result.races.length,
      preview: result.races.slice(0, 10), // Mostrar max 10 filas en preview
      allData: result.races,
      columnMapping: result.columnMapping,
      errors: result.errors,
      headerRowOffset: result.headerRowOffset,
    };
  }

  /**
   * Confirma la importacion: inserta las carreras parseadas en la DB.
   * Recibe el array de carreras (output del preview).
   */
  @Post('excel/confirm')
  async confirmImport(
    @Request() req: { user: { id: string } },
    @Body() body: { races: Array<{
      raceName: string;
      raceDate: string;
      sport?: string;
      raceType?: string;
      distance: number;
      distanceUnit?: string;
      timeSeconds: number;
      positionGeneral?: number;
      positionCategory?: number;
      totalParticipants?: number;
      notes?: string;
    }> },
  ) {
    if (!body.races || !Array.isArray(body.races) || body.races.length === 0) {
      throw new BadRequestException('No hay carreras para importar');
    }

    if (body.races.length > 500) {
      throw new BadRequestException('Maximo 500 carreras por importacion');
    }

    const results = await this.racesService.importBatch(
      body.races.map((r) => ({
        ...r,
        importedFrom: 'excel',
      })) as any,
      req.user.id,
    );

    return {
      imported: results.length,
      races: results,
    };
  }
}

