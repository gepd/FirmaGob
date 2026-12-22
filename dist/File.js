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
exports.File = void 0;
const crypto_1 = require("crypto");
const fs_1 = __importDefault(require("fs"));
const node_fetch_1 = __importDefault(require("node-fetch"));
const path_1 = require("path");
class File {
    static isURL(url) {
        return /(http|https):\/\/(\w+:{0,1}\w*@)?(\S+)(:[0-9]+)?(\/|\/([\w#!:.?+=&%@!\-\/]))?/gi.test(url);
    }
    static isPDF(path) {
        return /(\.(pdf))/gi.test(path);
    }
    static readFile(path) {
        if (fs_1.default.statSync(path).isFile()) {
            return fs_1.default.readFileSync((0, path_1.resolve)(path));
        }
        return null;
    }
    static readURL(url) {
        return __awaiter(this, void 0, void 0, function* () {
            const response = yield (0, node_fetch_1.default)(url);
            return response.buffer();
        });
    }
    static bufferChecksum(buffer) {
        return (0, crypto_1.createHash)("sha256").update(buffer).digest("base64");
    }
    static bufferToBase64(buffer) {
        return Buffer.from(buffer).toString("base64");
    }
    static fromBufferToHash(buffer) {
        return File.bufferChecksum(buffer);
    }
    static fromLocalToBuffer(path) {
        if (!fs_1.default.statSync(path).isFile() && !File.isPDF(path)) {
            throw new Error("La ruta indicada no es un archivo válido");
        }
        return File.readFile(path);
    }
    static fromLocal(path) {
        const bufferFile = File.fromLocalToBuffer(path);
        const base64 = File.bufferToBase64(bufferFile);
        const checksum = File.bufferChecksum(bufferFile);
        return { base64, checksum };
    }
    static fromLocalToHash(path) {
        const bufferFile = File.fromLocalToBuffer(path);
        return File.bufferChecksum(bufferFile);
    }
    static fromRemoteToBuffer(url) {
        return __awaiter(this, void 0, void 0, function* () {
            if (!File.isURL(url)) {
                throw new Error("La URL indicada no es válida");
            }
            return File.readURL(url);
        });
    }
    static fromRemote(url) {
        return __awaiter(this, void 0, void 0, function* () {
            if (!File.isURL(url)) {
                throw new Error("La URL indicada no es válida");
            }
            const bufferFile = yield File.fromRemoteToBuffer(url);
            const base64 = File.bufferToBase64(bufferFile);
            const checksum = File.bufferChecksum(bufferFile);
            return { base64, checksum };
        });
    }
    static fromRemoteToHash(url) {
        return __awaiter(this, void 0, void 0, function* () {
            if (!File.isURL(url)) {
                throw new Error("La URL indicada no es válida");
            }
            const bufferFile = yield File.fromRemoteToBuffer(url);
            return File.bufferChecksum(bufferFile);
        });
    }
    static base64ToBuffer(base64) {
        return Buffer.from(base64, "base64");
    }
    static bufferToDisk(filename, buffer) {
        fs_1.default.writeFileSync(filename, buffer);
    }
    static base64ToDisk(filename, base64) {
        const buffer = File.base64ToBuffer(base64);
        File.bufferToDisk(filename, buffer);
    }
}
exports.File = File;
