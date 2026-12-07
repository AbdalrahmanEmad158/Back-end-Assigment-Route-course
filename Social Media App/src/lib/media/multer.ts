import multer, { diskStorage } from "multer";

export function uploadMulter(){
    return multer({storage:diskStorage({})})
}

export function multerUploadSingleFile(fieldName:string){
    return uploadMulter().single(fieldName) 
}

export function multerUploadArrayFile(fieldName:string,maxCount:number){
    return uploadMulter().array(fieldName,maxCount) 
}