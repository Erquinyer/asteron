import { Router } from 'express'
import multer from 'multer'
import {
  getAll, getOcupados, getByFase, create, update, updateEstado, updateAvance, remove,
  getPlantilla, importar, previsualizarImportar, corregirTiempos, getCorrecciones, getEquipos, getSincronizaciones,
} from '../controllers/programacion.controller.js'
import { requirePlantScheduler, requireEstadoTurno, requireAvanceTurno } from '../middlewares/requirePlantScheduler.js'
import { requireModulo, requireAccion } from '../middlewares/requireModulo.js'

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024 } })

const lectura  = requireModulo(['programacion', 'proyectos'])
const crear    = [requirePlantScheduler, requireAccion('programacion', 'crear')]
const editar   = [requirePlantScheduler, requireAccion('programacion', 'editar')]
const eliminar = [requirePlantScheduler, requireAccion('programacion', 'eliminar')]

const router = Router()
router.get('/ocupados',       lectura, getOcupados)
router.get('/plantilla',      crear, getPlantilla)
router.get('/fase/:idFase',   lectura, getByFase)
router.get('/',               lectura, getAll)
router.post('/',              crear, create)
router.post('/importar/preview', crear, upload.single('archivo'), previsualizarImportar)
router.post('/importar',      crear, upload.single('archivo'), importar)
router.put('/:id',            editar, update)
// Iniciar y completar también los hace el operario asignado (ver requireEstadoTurno)
router.patch('/:id/estado',   requireEstadoTurno, updateEstado)
router.get('/:id/equipos',    lectura, getEquipos)
// El avance también lo ajusta el operario asignado, solo en las suyas (SC-04)
router.patch('/:id/avance',   requireAvanceTurno, updateAvance)
router.patch('/:id/tiempos',  editar, corregirTiempos)
router.get('/:id/correcciones', lectura, getCorrecciones)
// Acciones que la app guardó sin conexión (SC-05)
router.get('/:id/sincronizaciones', lectura, getSincronizaciones)
router.delete('/:id',         eliminar, remove)
export default router
