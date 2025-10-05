import { NodeHttpHandler } from "@smithy/node-http-handler";
import { AbstractObjectStore } from "./index";
import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { readFile, writeFile } from "fs/promises";
import { Readable, Writable } from "stream"
import { Agent } from "https";

class S3ObjectStore extends AbstractObjectStore{
    private client;
    private bucket;
    constructor(bucket: string, endpoint: string, verifyTLS: boolean = true){
        super()
        this.client = new S3Client({
            endpoint: endpoint,
            credentials: {
                accessKeyId: process.env.S3_ACCESS_KEY as string,
                secretAccessKey: process.env.S3_SECRET_KEY as string
            },
            region: 'us-east-1',
            forcePathStyle: true,
            requestHandler: new NodeHttpHandler({
                httpsAgent: new Agent({
                    rejectUnauthorized: verifyTLS
                })
            })
        });
        this.bucket = bucket;
    }
    
    async putObject(key: string, item: Buffer, mimeType: string, bucket?: string){

        const command = new PutObjectCommand({
            Bucket: bucket ?? this.bucket,
            Key: key,
            Body: item,
            ContentType: mimeType,

        })

        const resp = await this.client.send(command)
        return resp.$metadata.httpStatusCode === 200 ? true:false
    }

    private async getBufferFromReadStrem(stream: Readable): Promise<Buffer>{
        return new Promise((res, rej) => {
            let imageData: Buffer[] = [];
            try {
                stream.on("error", (err) => rej(err))
                stream.on('data', (chunk) => {
                    imageData.push(chunk)
                })
                stream.on("end", () => res(Buffer.concat(imageData)))
                
            } catch (error) {
                rej(error)
            }
        })
    }

    async getObject(key: string, bucket?: string): Promise<Buffer> {
        
        const command = new GetObjectCommand({
            Bucket: bucket ?? this.bucket,
            Key: key
        })

        const result = await this.client.send(command)

        const getObjectStream = result.Body as Readable;

        const imageData = await this.getBufferFromReadStrem(getObjectStream)
       
        return imageData;
    }

    async deleteObject(key: string, bucket?: string): Promise<boolean> {

        const command = new DeleteObjectCommand({
            Bucket: bucket ?? this.bucket,
            Key: key
        })

        const resp = await this.client.send(command);
        return resp.$metadata.httpStatusCode === 204 ? true:false
    }

    async generateSignedURL(key: string, method: "GET" | "PUT", uploadUrlExpiresIn?: number, getUrlExpiresIn?: number, bucket?: string): Promise<string> {
        let signedUrl = "";        
        switch(method){
            case "GET":
                const getcommand = new GetObjectCommand({
                    Bucket: bucket ?? this.bucket,
                    Key: key
                });
                
                signedUrl = await getSignedUrl(this.client, getcommand, {
                    expiresIn: getUrlExpiresIn ?? 60 * 60 
                });
                break;

            case "PUT":
                const command = new PutObjectCommand({
                    Bucket: bucket ?? this.bucket,
                    Key: key,
                })
                
                signedUrl = await getSignedUrl(
                    this.client, 
                    command, 
                    { 
                        expiresIn: uploadUrlExpiresIn ?? 60*3
                    })
                
                break;
        }

        return signedUrl
    }
}


(async () => {
    const Obj = new S3ObjectStore('uploads', 'https://server.techvariable.com:31010')
    // const bf = await readFile("./image/DummyImage.png")
    // Obj.putObject("Dummy_text_123", bf, "image/png")

    // const buf = await Obj.getObject("Dummy_image.png");
    // await writeFile('./image/ConstructedImage.png', buf)

    const url = await Obj.generateSignedURL("Hello", "PUT");
    console.log(url)

    // console.log( await Obj.deleteObject('Hello'));

})()