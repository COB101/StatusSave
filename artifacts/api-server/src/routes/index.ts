import { Router, type IRouter } from "express";
import healthRouter from "./health";
import storageRouter from "./storage";
import profilesRouter from "./profiles";
import productsRouter from "./products";
import publicRouter from "./public";
import analyticsRouter from "./analytics";

const router: IRouter = Router();

router.use(healthRouter);
router.use(storageRouter);
router.use(profilesRouter);
router.use(productsRouter);
router.use(publicRouter);
router.use(analyticsRouter);

export default router;
