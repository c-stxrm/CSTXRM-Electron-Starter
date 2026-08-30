export interface DialogServiceAPI {

    selectBackupFile(): Promise<string | null>;


    /**
     * Opens a save dialog.
     * Optional default filename.
     */
    selectSavePath(
        defaultName?: string
    ): Promise<string | null>;



    /**
     * Generic file picker.
     * Returns absolute filesystem path.
     */
    selectFile(): Promise<string | null>;



    /**
     * Reads a file selected by the user.
     * Returns raw bytes.
     */
    readFile(
        filePath:string
    ): Promise<ArrayBuffer>;

}