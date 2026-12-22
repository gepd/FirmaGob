"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.FirmaGob = exports.Purpose = exports.Environment = void 0;
const crypto_1 = require("crypto");
const node_fetch_1 = __importDefault(require("node-fetch"));
var Environment;
(function (Environment) {
    Environment[Environment["TEST"] = 0] = "TEST";
    Environment[Environment["PRODUCTION"] = 1] = "PRODUCTION";
})(Environment || (exports.Environment = Environment = {}));
var Purpose;
(function (Purpose) {
    Purpose["ATENDIDO"] = "Prop\u00F3sito General";
    Purpose["DESATENDIDO"] = "Desatendido";
})(Purpose || (exports.Purpose = Purpose = {}));
class FirmaGob {
    constructor() {
        this.url_desarrollo = "https://api.firma.cert.digital.gob.cl/firma/v2/files/tickets";
        this.url_produccion = "https://api.firma.digital.gob.cl/firma/v2/files/tickets";
        this.environment = Environment.TEST;
        this.entity = "Subsecretaría General de la Presidencia";
        this.run = "22222222";
        this.purpose = Purpose.DESATENDIDO;
        this.api_token_key = "sandbox";
        this.secret = "27a216342c744f89b7b82fa290519ba0";
        this.files = [];
    }
    setConfig(props) {
        this.entity = props.entity;
        this.api_token_key = props.api_token;
        this.secret = props.secret;
        this.environment = (props === null || props === void 0 ? void 0 : props.environment) || Environment.TEST;
    }
    setPurpose(purpose) {
        this.purpose = purpose;
    }
    setRun(run) {
        if (this.run && this.run !== run && this.files.length > 0) {
            console.warn("Se ha limpiado la lista de archivos debido a que se ha modificado el run, utiliza setRun antes de agregar archivos para evitar perderlos");
            this.files = [];
        }
        this.run = run;
    }
    addJSON(content, checksum) {
        this.files.push({
            "content-type": "application/json",
            description: "str",
            content,
            checksum,
        });
    }
    addPDF(content, checksum, layout) {
        this.files.push({
            "content-type": "application/pdf",
            description: "str",
            content,
            checksum,
            layout,
        });
    }
    addHash(hash) {
        this.files.push({
            "content-type": "application/pdf",
            content: hash,
        });
    }
    addXML(content, checksum, references, xmlObjects) {
        this.files.push({
            "content-type": "application/xml",
            description: "str",
            content,
            checksum,
            references,
            xmlObjects,
        });
    }
    addFiles(files) {
        this.files = files;
    }
    sign(signPayload, otp) {
        return __awaiter(this, void 0, void 0, function* () {
            var _a, _b;
            let url = this.url_produccion;
            if (!this.run) {
                throw new Error("El run no puede estar vacío utiliza setRun para modificarlo");
            }
            if (this.environment === Environment.TEST) {
                url = this.url_desarrollo;
                console.warn("Estás en el ambiente de pruebas, para cambiar a producción utiliza, setConfig");
            }
            if (this.run === "22222222") {
                console.warn("Estás utilizando el run de pruebas, para modificarlo utiliza setRun");
            }
            if (this.purpose === Purpose.ATENDIDO && !otp) {
                throw new Error("Los certificados de propósito general requieren de un código OTP");
            }
            if ((!signPayload.files || ((_a = signPayload.files) === null || _a === void 0 ? void 0 : _a.length) === 0) &&
                (!signPayload.hashes || ((_b = signPayload.hashes) === null || _b === void 0 ? void 0 : _b.length) === 0)) {
                throw new Error("Necesitas agregar al menos un archivo o un hash");
            }
            const header = {
                alg: "HS256",
                typ: "JWT",
            };
            const THIRTY_MINUTES = 29 * 60 * 1000;
            const expiration = new Date();
            const tzoffset = new Date().getTimezoneOffset() * 60000;
            expiration.setTime(expiration.getTime() - tzoffset + THIRTY_MINUTES);
            const payload = {
                entity: this.entity,
                run: this.run,
                purpose: this.purpose,
                expiration: expiration.toISOString(),
            };
            const header_str = JSON.stringify(header);
            const header_enc = Buffer.from(header_str).toString("base64");
            const payload_str = JSON.stringify(payload);
            const payload_enc = Buffer.from(payload_str)
                .toString("base64")
                .replace(/\=/g, "");
            const unsigned_token = `${header_enc}.${payload_enc}`;
            const signature_str = (0, crypto_1.createHmac)("sha256", this.secret).update(unsigned_token);
            const signature_enc = signature_str.digest("base64").replace(/\=/g, "");
            const token = `${unsigned_token}.${signature_enc}`;
            const headers = { "Content-Type": "application/json" };
            if (otp && this.purpose === Purpose.ATENDIDO) {
                headers.OTP = otp;
            }
            const body = JSON.stringify(Object.assign({ api_token_key: this.api_token_key, token }, signPayload));
            const response = yield (0, node_fetch_1.default)(url, {
                method: "post",
                body,
                headers,
            });
            const responseJson = yield response.json();
            const status = response.status;
            return Object.assign(Object.assign({}, responseJson), { status });
        });
    }
    signFiles(otp) {
        return __awaiter(this, void 0, void 0, function* () {
            const files = this.files;
            this.files = [];
            return this.sign({ files }, otp);
        });
    }
    signHashes(otp) {
        return __awaiter(this, void 0, void 0, function* () {
            const hashes = this.files;
            this.files = [];
            return this.sign({ hashes }, otp);
        });
    }
}
exports.FirmaGob = FirmaGob;
