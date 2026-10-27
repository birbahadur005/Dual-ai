package com.dualvision.ai.data.db

import androidx.room.*
import kotlinx.coroutines.flow.Flow

@Entity(tableName = "capture_pairs")
data class CapturePairEntity(
    @PrimaryKey val id: String,
    val timestamp: Long,
    val title: String,
    val frontImagePath: String,
    val backImagePath: String,
    val isConcurrent: Boolean,
    val originalTotalBytes: Long,
    val compressedTotalBytes: Long,
    val bytesSaved: Long,
    val savingsPercent: Float,
    val aiDenoiseApplied: Boolean,
    val aiClaheApplied: Boolean,
    val aiSharpenApplied: Boolean,
    val enhancementDurationMs: Long,
    val isCloudUploaded: Boolean = false
)

@Dao
interface CaptureDao {
    @Query("SELECT * FROM capture_pairs ORDER BY timestamp DESC")
    fun getAllCaptures(): Flow<List<CapturePairEntity>>

    @Query("SELECT * FROM capture_pairs WHERE id = :id LIMIT 1")
    suspend fun getCaptureById(id: String): CapturePairEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertCapture(capture: CapturePairEntity)

    @Delete
    suspend fun deleteCapture(capture: CapturePairEntity)

    @Query("DELETE FROM capture_pairs WHERE id = :id")
    suspend fun deleteById(id: String)

    @Query("SELECT SUM(bytesSaved) FROM capture_pairs")
    suspend fun getTotalStorageSaved(): Long?

    @Query("SELECT COUNT(*) FROM capture_pairs")
    suspend fun getTotalCaptureCount(): Int
}

@Database(entities = [CapturePairEntity::class], version = 1, exportSchema = false)
abstract class AppDatabase : RoomDatabase() {
    abstract fun captureDao(): CaptureDao
}
