# Hugging Face Docker Space: runs only Ollama with the "amigo" model baked in.
FROM ollama/ollama:latest

RUN useradd -m -u 1000 user
ENV HOME=/home/user \
    OLLAMA_HOST=0.0.0.0:7860 \
    OLLAMA_MODELS=/home/user/models \
    OLLAMA_NUM_PARALLEL=1 \
    OLLAMA_KEEP_ALIVE=24h

COPY --chown=user Modelfile /home/user/Modelfile
RUN mkdir -p /home/user/models && chown -R user:user /home/user
USER user

# Download the weights and build "amigo" at image build time so restarts start fast.
RUN ollama serve & \
    until ollama list >/dev/null 2>&1; do sleep 1; done; \
    ollama pull llama3.2:3b && ollama create amigo -f /home/user/Modelfile && ollama list

EXPOSE 7860
CMD ["serve"]
