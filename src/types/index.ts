export interface SSHConfig {
  host: string
  port: number
  username: string
  password: string
}

export interface FileItem {
  name: string
  isDirectory: boolean
  size: number
  modifiedAt: number
  permissions: string
}
