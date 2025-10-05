export abstract class AbstractObjectStore{
    /**
     * 
     * @param key 
     * @description get's an item from the Bucket via given key
     * @returns Buffer representing the output.
     */
    abstract getObject(key: string): Promise<Buffer>

    /**
     * 
     * @param key name of the object to be stored
     * @param item Object in Binary Form ( Buffer )
     * @param mimeType Type of the Object sent for decoding the Binary Object
     * @description adds an item to the Bucket via key, item and mimeType
     * @returns success status of the Action
     */
    abstract putObject(key: string, item: Buffer, mimeType: string): Promise<boolean>

    /**
     * 
     * @param key name of the Object
     * @description deletes an Object from the ObjectStore.
     * @returns success status of the Action
     */
    abstract deleteObject(key: string): Promise<boolean>

    /**
     * 
     * @param key 
     * @description generates a signed URL for put or get Object Action
     */
    abstract generateSignedURL(key: string, method: "GET" | "PUT" ): Promise<string>
}