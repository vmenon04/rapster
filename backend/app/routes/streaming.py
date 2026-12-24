"""
Streaming routes for serving HLS and audio files with proper CORS headers.
"""
import os
from typing import Optional
from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import Response, StreamingResponse
import httpx
from app.logger import get_logger
from app.dependencies import rate_limit_normal

router = APIRouter(prefix="/streaming", tags=["streaming"])
logger = get_logger("streaming_routes")

@router.get("/hls/{user_id}/{audio_id}/master.m3u8")
async def serve_hls_master(
    user_id: str,
    audio_id: int,
    request: Request,
    _: None = rate_limit_normal
):
    """Serve HLS master playlist with CORS headers."""
    try:
        # Construct the R2 URL
        r2_url = f"https://1df6a6e6858f1610aaaa1c2a8d2a6c8d.r2.cloudflarestorage.com/music-audio-files-bucket/audio/{user_id}/{audio_id}/hls/master.m3u8"
        
        logger.info(f"Proxying HLS master playlist from: {r2_url}")
        
        async with httpx.AsyncClient() as client:
            response = await client.get(r2_url)
            
        if response.status_code != 200:
            logger.error(f"Failed to fetch HLS master playlist: {response.status_code}")
            raise HTTPException(status_code=404, detail="HLS master playlist not found")
        
        # Return the playlist content with CORS headers
        return Response(
            content=response.content,
            media_type="application/vnd.apple.mpegurl",
            headers={
                "Access-Control-Allow-Origin": "*",
                "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
                "Access-Control-Allow-Headers": "*",
                "Cache-Control": "public, max-age=3600"
            }
        )
        
    except Exception as e:
        logger.error(f"Error serving HLS master playlist: {e}")
        raise HTTPException(status_code=500, detail="Failed to serve HLS playlist")


@router.get("/hls/{user_id}/{audio_id}/{quality}/{filename}")
async def serve_hls_segment(
    user_id: str,
    audio_id: int,
    quality: str,
    filename: str,
    _: None = rate_limit_normal
):
    """Serve HLS segment files and playlists with CORS headers."""
    try:
        # Construct the R2 URL
        r2_url = f"https://1df6a6e6858f1610aaaa1c2a8d2a6c8d.r2.cloudflarestorage.com/music-audio-files-bucket/audio/{user_id}/{audio_id}/hls/{quality}/{filename}"
        
        logger.debug(f"Proxying HLS segment from: {r2_url}")
        
        async with httpx.AsyncClient() as client:
            response = await client.get(r2_url)
            
        if response.status_code != 200:
            logger.error(f"Failed to fetch HLS segment: {response.status_code}")
            raise HTTPException(status_code=404, detail="HLS segment not found")
        
        # Determine content type
        content_type = "application/vnd.apple.mpegurl" if filename.endswith('.m3u8') else "audio/mpeg"
        
        # Return the content with CORS headers
        return Response(
            content=response.content,
            media_type=content_type,
            headers={
                "Access-Control-Allow-Origin": "*",
                "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
                "Access-Control-Allow-Headers": "*",
                "Cache-Control": "public, max-age=3600"
            }
        )
        
    except Exception as e:
        logger.error(f"Error serving HLS segment: {e}")
        raise HTTPException(status_code=500, detail="Failed to serve HLS segment")


@router.options("/hls/{path:path}")
async def hls_options(path: str):
    """Handle CORS preflight requests for HLS endpoints."""
    return Response(
        headers={
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
            "Access-Control-Allow-Headers": "*",
            "Access-Control-Max-Age": "3600"
        }
    )
