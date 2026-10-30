import { queryData } from "@/lib/file-manager/data";
import { runStudioCommand as callData } from "@/lib/database/commands";
import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  FileRecord,
  GetFileByPathParams,
  GenerateStoragePathParams,
  CreateFileData,
} from "./types";

/**
 * Get file by path
 * @param supabase - Supabase client instance
 * @param userId - User ID
 * @param filePath - Full file path
 * @returns File record or null if not found
 */
export async function getFileByPath(
  supabase: SupabaseClient,
  userId: string,
  filePath: string,
): Promise<FileRecord | null> {
  const { data, error } = await callData<FileRecord[]>(
    supabase,
    "studio.get_file_by_path",
    {
      p_user_id: userId,
      p_file_path: filePath,
    } as GetFileByPathParams,
  );

  if (error) {
    console.error("Error getting file by path:", error);
    return null;
  }

  return data?.[0] || null;
}

/**
 * Generate storage path for a file
 * @param supabase - Supabase client instance
 * @param userId - User ID
 * @param fileName - File name
 * @returns Storage path string or null if error
 */
export async function generateStoragePath(
  supabase: SupabaseClient,
  userId: string,
  fileName: string,
): Promise<string | null> {
  const { data, error } = await callData<string>(
    supabase,
    "studio.generate_storage_path",
    {
      p_user_id: userId,
      p_file_name: fileName,
    } as GenerateStoragePathParams,
  );

  if (error) {
    console.error("Error generating storage path:", error);
    return null;
  }

  return data;
}

/**
 * Create a file record in the database
 * @param supabase - Supabase client instance
 * @param userId - User ID
 * @param fileData - File data
 * @returns Created file record or null if error
 */
export async function createFileRecord(
  supabase: SupabaseClient,
  userId: string,
  fileData: CreateFileData,
): Promise<FileRecord | null> {
  const { data, error } = await queryData(supabase, "studio.file_entries", {
    operation: "insert",
    values: {
      ...fileData,
      user_id: userId,
      bucket_id: fileData.bucket_id || "studio-files",
      is_directory: false,
      is_deleted: false,
    },
    select: "*",
    one: "single",
  });

  if (error) {
    console.error("Error creating file record:", error);
    return null;
  }

  return data as FileRecord;
}

/**
 * Soft delete a file (mark as deleted)
 * Uses the owner/capability-bound transaction to trash the complete subtree atomically.
 * @param supabase - Supabase client instance
 * @param fileId - File ID
 * @param userId - User ID
 * @returns true if successful, false otherwise
 */
export async function deleteFile(
  supabase: SupabaseClient,
  fileId: string,
  userId: string,
): Promise<boolean> {
  const { data: commandData, error: commandError } = await callData<boolean>(
    supabase,
    "studio.soft_delete_file",
    {
      p_file_id: fileId,
      p_user_id: userId,
    },
  );

  if (commandError) console.error("File deletion failed:", commandError.code);
  return !commandError && commandData === true;
}

/**
 * Update file metadata (rename, display name, etc.)
 * @param supabase - Supabase client instance
 * @param fileId - File ID
 * @param userId - User ID
 * @param updates - Partial file record with fields to update
 * @returns Updated file record or null if error
 */
export async function updateFileMetadata(
  supabase: SupabaseClient,
  fileId: string,
  userId: string,
  updates: Partial<
    Pick<FileRecord, "display_name" | "file_name" | "file_path">
  >,
): Promise<FileRecord | null> {
  const { data, error } = await queryData(supabase, "studio.file_entries", {
    operation: "update",
    values: {
      ...updates,
      updated_at: new Date().toISOString(),
    },
    select: "*",
    one: "single",
    filters: [
      ["id", "eq", fileId],
      ["user_id", "eq", userId],
    ],
  });

  if (error) {
    console.error("Error updating file metadata:", error);
    return null;
  }

  return data as FileRecord;
}
