package com.dualvision.ai.ui

import androidx.camera.view.PreviewView
import androidx.compose.animation.*
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView

enum class ViewfinderLayout {
    SPLIT, PIP
}

@Composable
fun CameraScreen(
    isConcurrentSupported: Boolean,
    onShutterClick: () -> Unit,
    onNavigateGallery: () -> Unit,
    onNavigateSettings: () -> Unit
) {
    var layoutMode by remember { mutableStateOf(ViewfinderLayout.SPLIT) }
    var isFrontPrimaryInPip by remember { mutableStateOf(false) }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(Color(0xFF050811))
    ) {
        if (layoutMode == ViewfinderLayout.SPLIT) {
            Column(modifier = Modifier.fillMaxSize()) {
                Box(
                    modifier = Modifier
                        .weight(1f)
                        .fillMaxWidth()
                        .padding(horizontal = 12.dp, vertical = 6.dp)
                        .clip(RoundedCornerShape(20.dp))
                        .border(1.dp, Color(0xFF1E293B), RoundedCornerShape(20.dp))
                ) {
                    AndroidView(
                        factory = { ctx -> PreviewView(ctx) },
                        modifier = Modifier.fillMaxSize()
                    )
                    Text(
                        text = "FRONT CAMERA",
                        color = Color.White.copy(alpha = 0.8f),
                        style = MaterialTheme.typography.labelSmall,
                        modifier = Modifier
                            .align(Alignment.TopStart)
                            .padding(12.dp)
                            .background(Color.Black.copy(alpha = 0.5f), RoundedCornerShape(6.dp))
                            .padding(horizontal = 8.dp, vertical = 4.dp)
                    )
                }

                Box(
                    modifier = Modifier
                        .weight(1f)
                        .fillMaxWidth()
                        .padding(horizontal = 12.dp, vertical = 6.dp)
                        .clip(RoundedCornerShape(20.dp))
                        .border(1.dp, Color(0xFF1E293B), RoundedCornerShape(20.dp))
                ) {
                    AndroidView(
                        factory = { ctx -> PreviewView(ctx) },
                        modifier = Modifier.fillMaxSize()
                    )
                    Text(
                        text = "REAR CAMERA",
                        color = Color.White.copy(alpha = 0.8f),
                        style = MaterialTheme.typography.labelSmall,
                        modifier = Modifier
                            .align(Alignment.TopStart)
                            .padding(12.dp)
                            .background(Color.Black.copy(alpha = 0.5f), RoundedCornerShape(6.dp))
                            .padding(horizontal = 8.dp, vertical = 4.dp)
                    )
                }
            }
        } else {
            Box(modifier = Modifier.fillMaxSize()) {
                AndroidView(
                    factory = { ctx -> PreviewView(ctx) },
                    modifier = Modifier.fillMaxSize()
                )
                Box(
                    modifier = Modifier
                        .align(Alignment.TopEnd)
                        .padding(top = 48.dp, end = 16.dp)
                        .size(130.dp, 190.dp)
                        .clip(RoundedCornerShape(16.dp))
                        .border(2.dp, Color(0xFF06B6D4), RoundedCornerShape(16.dp))
                        .clickable { isFrontPrimaryInPip = !isFrontPrimaryInPip }
                ) {
                    AndroidView(
                        factory = { ctx -> PreviewView(ctx) },
                        modifier = Modifier.fillMaxSize()
                    )
                }
            }
        }

        if (!isConcurrentSupported) {
            Surface(
                color = Color(0xFF1E293B).copy(alpha = 0.9f),
                shape = RoundedCornerShape(24.dp),
                modifier = Modifier
                    .align(Alignment.TopCenter)
                    .padding(top = 44.dp)
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier.padding(horizontal = 14.dp, vertical = 6.dp)
                ) {
                    Icon(
                        Icons.Default.Info,
                        contentDescription = null,
                        tint = Color(0xFFF59E0B),
                        modifier = Modifier.size(16.dp)
                    )
                    Spacer(modifier = Modifier.width(6.dp))
                    Text(
                        text = "Sequential Fallback Active",
                        style = MaterialTheme.typography.labelSmall,
                        color = Color.White
                    )
                }
            }
        }

        Row(
            modifier = Modifier
                .align(Alignment.BottomCenter)
                .fillMaxWidth()
                .padding(bottom = 36.dp, start = 24.dp, end = 24.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            IconButton(
                onClick = onNavigateGallery,
                modifier = Modifier
                    .size(52.dp)
                    .background(Color(0xFF1E293B).copy(alpha = 0.8f), CircleShape)
            ) {
                Icon(Icons.Default.PhotoLibrary, contentDescription = "Gallery", tint = Color.White)
            }

            Box(
                contentAlignment = Alignment.Center,
                modifier = Modifier
                    .size(80.dp)
                    .clip(CircleShape)
                    .border(4.dp, Color(0xFF06B6D4), CircleShape)
                    .clickable { onShutterClick() }
            ) {
                Box(
                    modifier = Modifier
                        .size(62.dp)
                        .background(Color.White, CircleShape)
                )
            }

            IconButton(
                onClick = {
                    layoutMode = if (layoutMode == ViewfinderLayout.SPLIT) ViewfinderLayout.PIP else ViewfinderLayout.SPLIT
                },
                modifier = Modifier
                    .size(52.dp)
                    .background(Color(0xFF1E293B).copy(alpha = 0.8f), CircleShape)
            ) {
                Icon(
                    if (layoutMode == ViewfinderLayout.SPLIT) Icons.Default.PictureInPicture else Icons.Default.VerticalSplit,
                    contentDescription = "Toggle Layout",
                    tint = Color.White
                )
            }
        }
    }
}
