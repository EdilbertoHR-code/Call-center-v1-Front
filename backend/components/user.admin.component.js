const express = require('express');
const router = express.Router();
const { ClerkExpressRequireAuth } = require('@clerk/clerk-sdk-node');
const adminController = require('../controllers/user.admin.controller');



router.post('/staff', ClerkExpressRequireAuth(), adminController.crearUsuarioStaff);
router.get('/staff', ClerkExpressRequireAuth(), adminController.obtenerUsuariosStaff);
router.patch('/staff/:id',  ClerkExpressRequireAuth(),adminController.actualizarUsuarioStaff);
router.get('/companies', ClerkExpressRequireAuth(), adminController.obtenerTodasLasEmpresas);

router.delete('/staff/:id', ClerkExpressRequireAuth(), adminController.eliminarUsuarioStaff);


router.patch('/seleccionar-empresa', ClerkExpressRequireAuth(), adminController.seleccionarEmpresaSoporte);


module.exports = router;

